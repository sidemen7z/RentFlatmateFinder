const { Notification } = require('../models');

/**
 * Send email using Resend API.
 */
async function sendViaResend(to, subject, htmlContent) {
  const { Resend } = require('resend');
  const resend = new Resend(process.env.RESEND_API_KEY);

  await resend.emails.send({
    from: process.env.EMAIL_FROM || 'onboarding@resend.dev',
    to,
    subject,
    html: htmlContent,
  });
}

/**
 * Send email using Brevo (Sendinblue) API.
 */
async function sendViaBrevo(to, subject, htmlContent) {
  const axios = require('axios');

  await axios.post(
    'https://api.brevo.com/v3/smtp/email',
    {
      sender: { email: process.env.EMAIL_FROM || 'noreply@rentfinder.app' },
      to: [{ email: to }],
      subject,
      htmlContent,
    },
    {
      headers: {
        'api-key': process.env.BREVO_API_KEY,
        'Content-Type': 'application/json',
      },
    }
  );
}

/**
 * Send an email using the configured provider.
 * Gracefully handles failures — never crashes the request.
 */
async function sendEmail(to, subject, htmlContent) {
  const provider = (process.env.EMAIL_PROVIDER || '').toLowerCase();

  if (!provider || (provider === 'resend' && !process.env.RESEND_API_KEY) ||
      (provider === 'brevo' && !process.env.BREVO_API_KEY)) {
    console.log(`📧 [Email Skipped] No email provider configured. Would send to: ${to}, Subject: ${subject}`);
    return false;
  }

  try {
    if (provider === 'brevo') {
      await sendViaBrevo(to, subject, htmlContent);
    } else {
      await sendViaResend(to, subject, htmlContent);
    }
    console.log(`📧 [Email Sent] To: ${to}, Subject: ${subject}`);
    return true;
  } catch (err) {
    console.error(`📧 [Email Failed] To: ${to}, Error: ${err.message}`);
    return false;
  }
}

/**
 * Notify owner when a high-match tenant (score > 80) expresses interest.
 */
async function sendHighMatchNotification(ownerEmail, ownerId, tenantName, score, listingTitle) {
  const subject = `🏠 High Match Alert! ${tenantName} is interested in "${listingTitle}"`;
  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0f172a; color: #e2e8f0; padding: 32px; border-radius: 12px;">
      <h1 style="color: #06b6d4; margin-bottom: 8px;">🎯 High Compatibility Match!</h1>
      <p style="font-size: 16px; line-height: 1.6;">
        Great news! <strong style="color: #8b5cf6;">${tenantName}</strong> has expressed interest in your listing
        <strong>"${listingTitle}"</strong> with a compatibility score of
        <span style="color: #22c55e; font-size: 24px; font-weight: bold;">${score}/100</span>.
      </p>
      <p style="font-size: 14px; color: #94a3b8;">
        Log in to your dashboard to review and accept or decline this interest.
      </p>
      <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #334155; font-size: 12px; color: #64748b;">
        Rent & Flatmate Finder — Finding your perfect match
      </div>
    </div>
  `;

  const sent = await sendEmail(ownerEmail, subject, html);

  // Log notification
  await Notification.create({
    user_id: ownerId,
    type: 'high_match',
    message: `High match (${score}/100): ${tenantName} interested in "${listingTitle}"`,
  });

  return sent;
}

/**
 * Notify tenant when owner accepts or declines their interest.
 */
async function sendInterestResponseNotification(tenantEmail, tenantId, status, listingTitle, ownerName) {
  const isAccepted = status === 'accepted';
  const subject = isAccepted
    ? `✅ Your interest in "${listingTitle}" was accepted!`
    : `❌ Your interest in "${listingTitle}" was declined`;

  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0f172a; color: #e2e8f0; padding: 32px; border-radius: 12px;">
      <h1 style="color: ${isAccepted ? '#22c55e' : '#ef4444'}; margin-bottom: 8px;">
        ${isAccepted ? '🎉 Interest Accepted!' : '😔 Interest Declined'}
      </h1>
      <p style="font-size: 16px; line-height: 1.6;">
        ${isAccepted
          ? `<strong style="color: #8b5cf6;">${ownerName}</strong> has accepted your interest in <strong>"${listingTitle}"</strong>. You can now chat with them directly!`
          : `Unfortunately, <strong>${ownerName}</strong> has declined your interest in <strong>"${listingTitle}"</strong>. Keep looking — there are more great listings!`
        }
      </p>
      <p style="font-size: 14px; color: #94a3b8;">
        ${isAccepted ? 'Log in to start chatting!' : 'Browse more listings on your dashboard.'}
      </p>
      <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #334155; font-size: 12px; color: #64748b;">
        Rent & Flatmate Finder — Finding your perfect match
      </div>
    </div>
  `;

  const sent = await sendEmail(tenantEmail, subject, html);

  await Notification.create({
    user_id: tenantId,
    type: `interest_${status}`,
    message: `Your interest in "${listingTitle}" was ${status} by ${ownerName}`,
  });

  return sent;
}

module.exports = {
  sendEmail,
  sendHighMatchNotification,
  sendInterestResponseNotification,
};
