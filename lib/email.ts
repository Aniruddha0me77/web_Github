import 'server-only'
import { Resend } from 'resend'
import { ConfigError } from './db'

export async function sendLoginCode(to: string, name: string, code: string) {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    throw new ConfigError('RESEND_API_KEY is not set. Add it in Vars to send verification codes.')
  }
  const from = process.env.EMAIL_FROM || 'My Drive <onboarding@resend.dev>'
  const resend = new Resend(apiKey)
  const { error } = await resend.emails.send({
    from,
    to,
    subject: `${code} is your My Drive code`,
    text: `Hi ${name},\n\nYour My Drive verification code is ${code}.\nIt expires in 10 minutes. If you didn't try to sign in, you can ignore this email.`,
    html: `<div style="font-family:system-ui,sans-serif;font-size:16px;color:#0b1b2b">
      <p>Hi ${escapeHtml(name)},</p>
      <p>Your My Drive verification code is:</p>
      <p style="font-size:32px;font-weight:700;letter-spacing:8px">${code}</p>
      <p>It expires in 10 minutes. If you didn't try to sign in, you can ignore this email.</p>
    </div>`,
  })
  if (error) throw new Error(`Email delivery failed: ${error.message}`)
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string,
  )
}
