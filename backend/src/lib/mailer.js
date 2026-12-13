import { env } from '../config/env.js';
import { TOKEN_TYPES, buildLink } from './one-time-tokens.js';

/**
 * Minimal transactional email layer (LM-227).
 *
 * Until a real provider is configured, every message is printed to the server
 * log so the verification / reset flows can be tested end to end in development.
 * Set MAIL_TRANSPORT=webhook + MAIL_WEBHOOK_URL to hand messages to an email
 * service (Resend, Postmark, a relay, ...) without adding an SMTP dependency.
 */
async function deliver({ to, subject, text, html }) {
  if (env.MAIL_TRANSPORT === 'webhook') {
    // env.js already requires the URL, but never fall back to logging a message
    // (which carries the one-time link) if configuration drifts.
    if (!env.MAIL_WEBHOOK_URL) {
      throw new Error('MAIL_TRANSPORT=webhook requires MAIL_WEBHOOK_URL');
    }

    const response = await fetch(env.MAIL_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: env.MAIL_FROM, to, subject, text, html }),
    });
    if (!response.ok) {
      throw new Error(`Mail webhook responded with ${response.status}`);
    }
    return;
  }

  console.info(
    ['', '─── outbound email ─────────────────────────────', `To: ${to}`, `Subject: ${subject}`, '', text, '────────────────────────────────────────────────', ''].join('\n'),
  );
}

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** User-controlled values (display names) must not inject markup into emails. */
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}

function layout(title, body, buttonLabel, url) {
  return `<!doctype html>
<html>
  <body style="margin:0;background:#f7f8fc;font-family:Inter,system-ui,-apple-system,'Segoe UI',sans-serif;color:#0f172a">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:20px;padding:32px">
          <tr><td>
            <p style="margin:0 0 8px;font-size:13px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#4f46e5">LIFE MEMORY</p>
            <h1 style="margin:0 0 16px;font-size:22px">${title}</h1>
            <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#475569">${body}</p>
            <p style="margin:0 0 24px">
              <a href="${url}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 20px;border-radius:12px">${buttonLabel}</a>
            </p>
            <p style="margin:0;font-size:12px;line-height:1.6;color:#94a3b8">If the button does not work, copy this link into your browser:<br /><a href="${url}" style="color:#4f46e5;word-break:break-all">${url}</a></p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
}

export async function sendVerificationEmail(user, token) {
  const url = buildLink('/verify-email', token);
  const subject = 'Confirm your LIFE MEMORY email';
  const text = [
    `Hi ${user.displayName},`,
    '',
    'Welcome to LIFE MEMORY. Confirm your email address to secure your account:',
    url,
    '',
    'This link expires in 24 hours. If you did not create an account, you can ignore this email.',
  ].join('\n');

  await deliver({
    to: user.email,
    subject,
    text,
    html: layout(
      'Confirm your email',
      `Hi ${escapeHtml(user.displayName)}, welcome to LIFE MEMORY. Confirm your email address to finish securing your account. This link expires in 24 hours.`,
      'Confirm email',
      url,
    ),
  });

  return { to: user.email, type: TOKEN_TYPES.VERIFY_EMAIL, url };
}

export async function sendPasswordResetEmail(user, token) {
  const url = buildLink('/reset-password', token);
  const subject = 'Reset your LIFE MEMORY password';
  const text = [
    `Hi ${user.displayName},`,
    '',
    'Someone requested a password reset for your LIFE MEMORY account. Choose a new password here:',
    url,
    '',
    'This link expires in 1 hour and can only be used once. If this was not you, no action is needed.',
  ].join('\n');

  await deliver({
    to: user.email,
    subject,
    text,
    html: layout(
      'Reset your password',
      'Someone requested a password reset for your LIFE MEMORY account. This link expires in 1 hour and can only be used once. If this was not you, no action is needed.',
      'Choose a new password',
      url,
    ),
  });

  return { to: user.email, type: TOKEN_TYPES.RESET_PASSWORD, url };
}
