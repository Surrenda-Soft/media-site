export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getAdminAreaUrl(siteUrl, category) {
  const cleanSiteUrl = String(siteUrl || 'https://gooddeed.day').replace(/\/+$/, '');
  const isSupporter =
    category === 'Supporting organisation' ||
    category === 'Statement of Support' ||
    category === 'Faith and community leader participation';
  return `${cleanSiteUrl}/admin?tab=${isSupporter ? 'supporters' : 'enquiries'}`;
}

export function buildAdminNotificationEmail({ enquiry, enquiryId, siteUrl = 'https://gooddeed.day', approveUrl = null }) {
  const cleanSiteUrl = String(siteUrl || 'https://gooddeed.day').replace(/\/+$/, '');
  const adminAreaUrl = getAdminAreaUrl(cleanSiteUrl, enquiry.category);
  const titleLabel = enquiry.organisation || enquiry.fullName || 'New Submission';
  const subject = `[Good Deed Day] New ${enquiry.category || 'Enquiry'} submission — ${titleLabel}`;

  const fields = [
    ['Category', enquiry.category],
    ['Full Name', enquiry.fullName],
    ['Email', enquiry.email],
    ['Organisation', enquiry.organisation],
    ['Organisation Category', enquiry.orgCategory],
    ['Position / Title', enquiry.position],
    ['Phone', enquiry.phone],
    ['Website URL', enquiry.websiteUrl],
    ['Proposed Statement of Support', enquiry.statementText],
    ['Message / Notes', enquiry.message],
    ['Logo URL', enquiry.logoUrl],
    ['Headshot Photo URL', enquiry.photoUrl],
    ['Submitted At', enquiry.createdAt],
    ['Enquiry ID', enquiryId],
  ].filter(([, val]) => val !== undefined && val !== null && String(val).trim() !== '');

  const rowsHtml = fields
    .map(
      ([label, val]) =>
        `<tr><th align="left" style="padding:8px 12px;border:1px solid #e5e7eb;background:#faf8f2;color:#073e48;vertical-align:top;width:210px;">${escapeHtml(
          label
        )}</th><td style="padding:8px 12px;border:1px solid #e5e7eb;color:#1f2937;white-space:pre-wrap;word-break:break-word;">${escapeHtml(
          val
        )}</td></tr>`
    )
    .join('');

  const approveBlockHtml = approveUrl
    ? `<div style="margin:24px 0 12px;"><a href="${escapeHtml(
        approveUrl
      )}" style="display:inline-block;padding:12px 22px;background:#f5ae13;color:#073e48;font-weight:700;text-decoration:none;border-radius:8px;">Approve &amp; Publish</a></div>`
    : '';

  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:640px;margin:0 auto;color:#1f2937;">
  <h2 style="color:#073e48;margin-bottom:8px;">New Good Deed Day Submission</h2>
  <p style="margin-top:0;color:#43575b;">A new <strong>${escapeHtml(
    enquiry.category || 'Enquiry'
  )}</strong> form submission has been received.</p>
  <table style="border-collapse:collapse;width:100%;margin:16px 0;font-size:14px;">${rowsHtml}</table>
  ${approveBlockHtml}
  <p style="margin-top:12px;font-size:14px;">Need to make edits first? <a href="${escapeHtml(
    adminAreaUrl
  )}" style="color:#073e48;font-weight:600;">Open Admin Console</a></p>
</div>`;

  const textLines = [
    `New Good Deed Day submission (${enquiry.category || 'Enquiry'})`,
    '',
    ...fields.map(([label, val]) => `${label}: ${String(val)}`),
    '',
    ...(approveUrl ? [`Approve & Publish: ${approveUrl}`, ''] : []),
    `Open Admin Console (if edits are required): ${adminAreaUrl}`,
  ];

  return { subject, html, text: textLines.join('\n') };
}

export function buildSubmitterThankYouEmail({ enquiry, siteUrl = 'https://gooddeed.day' }) {
  const cleanSiteUrl = String(siteUrl || 'https://gooddeed.day').replace(/\/+$/, '');
  const name = String(enquiry.fullName || 'Friend').trim() || 'Friend';
  const subject = 'Thank you for Supporting Good Deed Day';

  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:600px;margin:0 auto;color:#1f2937;">
  <h2 style="color:#073e48;">Thank you for Supporting Good Deed Day</h2>
  <p>Hi ${escapeHtml(name)},</p>
  <p>Thank you for your submission (${escapeHtml(
    enquiry.category || 'General enquiry'
  )}). Our campaign team has received your details and will review them shortly.</p>
  <p>Together, we can help light up Australia on 14 December.</p>
  <p style="margin-top:20px;font-size:14px;color:#43575b;">Warm regards,<br />Good Deed Day Australia<br /><a href="${escapeHtml(
    cleanSiteUrl
  )}" style="color:#073e48;">${escapeHtml(cleanSiteUrl)}</a></p>
</div>`;

  const text = [
    'Thank you for Supporting Good Deed Day',
    '',
    `Hi ${name},`,
    '',
    `Thank you for your submission (${enquiry.category || 'General enquiry'}). Our campaign team has received your details and will review them shortly.`,
    '',
    'Together, we can help light up Australia on 14 December.',
    '',
    'Warm regards,',
    'Good Deed Day Australia',
    cleanSiteUrl,
  ].join('\n');

  return { subject, html, text };
}

export async function sendEnquiryEmails({
  enquiry,
  enquiryId,
  approveUrl = null,
  env = process.env,
  createTransport = null,
}) {
  const host = String(env.SMTP_HOST || '').trim();
  const user = String(env.SMTP_USERNAME || '').trim();
  const pass = String(env.SMTP_PASSWORD || '').trim();

  if (!host || !user || !pass) {
    return { sentAdmin: false, sentSubmitter: false, skipped: true };
  }

  const port = Number(env.SMTP_PORT || 587);
  const from = String(env.SMTP_FROM || 'Good Deed Day <admin@surrendasoft.com>').trim();
  const clientEmail = String(env.CLIENT_NOTIFY_EMAIL || '').trim();
  const siteUrl = String(env.SITE_URL || 'https://gooddeed.day').trim();

  const transportFactory =
    createTransport ?? (await import('nodemailer')).default.createTransport;
  const transporter = transportFactory({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  let sentAdmin = false;
  let sentSubmitter = false;

  if (clientEmail) {
    try {
      const adminMail = buildAdminNotificationEmail({ enquiry, enquiryId, siteUrl, approveUrl });
      await transporter.sendMail({
        from,
        to: clientEmail,
        replyTo: enquiry.email || undefined,
        subject: adminMail.subject,
        html: adminMail.html,
        text: adminMail.text,
      });
      sentAdmin = true;
    } catch (err) {
      console.error('Failed to send admin enquiry notification email:', err);
    }
  }

  const submitterEmail = String(enquiry.email || '').trim();
  if (submitterEmail) {
    try {
      const thankYouMail = buildSubmitterThankYouEmail({ enquiry, siteUrl });
      await transporter.sendMail({
        from,
        to: submitterEmail,
        subject: thankYouMail.subject,
        html: thankYouMail.html,
        text: thankYouMail.text,
      });
      sentSubmitter = true;
    } catch (err) {
      console.error('Failed to send submitter thank-you email:', err);
    }
  }

  return { sentAdmin, sentSubmitter, skipped: false };
}
