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

export interface EmailDispatchResult {
  delivery: 'resend' | 'dev_preview'
  messageId: string | null
}

interface ResendEmailResponse {
  id?: string
  message?: string
}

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

function buildInvitationEmailContent(input: InvitationEmailInput): {
  subject: string
  text: string
  html: string
} {
  const portalName =
    input.targetPortal === 'admin' ? 'BrightStart Admin Console' : 'BrightStart LMS & M&E Portal'
  const expiryLabel = new Date(input.expiresAtIso).toLocaleString('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  })

  const subject = `You're invited to ${portalName}`

  const text = [
    `Hello ${input.fullName},`,
    '',
    `${input.invitedByName} has invited you to join the ${portalName} as ${input.roleLabel} (${input.assignmentLabel}).`,
    '',
    'Complete your account setup and create your password using the link below:',
    input.inviteUrl,
    '',
    `This invitation link expires on ${expiryLabel} UTC.`,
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

  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background-color:#f4f7fb;font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#17243a;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border-radius:20px;border:1px solid #e2e8f0;overflow:hidden;">
            <tr>
              <td style="background-color:#28458b;padding:24px 32px;">
                <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#f5c36a;">
                  Jubilee &amp; TEN Partners · STCCI
                </p>
                <h1 style="margin:6px 0 0;font-size:22px;line-height:1.3;font-weight:800;color:#ffffff;">
                  Bright<span style="color:#f08a18;">Start</span>
                </h1>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <p style="margin:0 0 12px;font-size:16px;font-weight:700;color:#17243a;">
                  Hello ${safeName},
                </p>
                <p style="margin:0 0 20px;font-size:14.5px;line-height:1.65;color:#334155;">
                  <strong>${safeInviter}</strong> has invited you to join the <strong>${safePortal}</strong>. Use the link below to set your password and activate your account.
                </p>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;margin-bottom:24px;">
                  <tr>
                    <td style="padding:14px 18px;font-size:13.5px;line-height:1.6;color:#334155;">
                      <div><strong style="color:#17243a;">Role:</strong> ${safeRole}</div>
                      <div><strong style="color:#17243a;">Assignment:</strong> ${safeAssignment}</div>
                      <div><strong style="color:#17243a;">Expires:</strong> ${safeExpiry} UTC</div>
                    </td>
                  </tr>
                </table>
                <table role="presentation" cellspacing="0" cellpadding="0" style="margin-bottom:24px;">
                  <tr>
                    <td align="center" style="border-radius:9999px;background-color:#28458b;">
                      <a href="${safeUrl}" style="display:inline-block;padding:13px 28px;font-size:14.5px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:9999px;">
                        Accept invitation &amp; set password
                      </a>
                    </td>
                  </tr>
                </table>
                <p style="margin:0 0 8px;font-size:12.5px;color:#64748b;">
                  Or copy and paste this link into your browser:
                </p>
                <p style="margin:0 0 20px;font-size:12px;word-break:break-all;color:#28458b;">
                  ${safeUrl}
                </p>
                <p style="margin:0;font-size:12px;line-height:1.5;color:#94a3b8;">
                  If you were not expecting this invitation, you can safely ignore this message.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`

  return { subject, text, html }
}

export async function sendInvitationEmail(
  input: InvitationEmailInput,
): Promise<EmailDispatchResult> {
  const { subject, text, html } = buildInvitationEmailContent(input)

  if (!isResendConfigured()) {
    if (env.nodeEnv === 'production') {
      throw new Error(
        'Email delivery is not configured. Set RESEND_API_KEY and EMAIL_FROM.',
      )
    }
    console.info(
      `[BrightStart Email Dev Preview] Invitation for ${input.toEmail} (${input.roleLabel}): ${input.inviteUrl}`,
    )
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
      to: [input.toEmail],
      subject,
      text,
      html,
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
