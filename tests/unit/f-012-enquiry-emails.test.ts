import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  buildAdminNotificationEmail,
  buildSubmitterThankYouEmail,
  getAdminAreaUrl,
  sendEnquiryEmails,
} from '../../functions/enquiryMailer.js';

test('getAdminAreaUrl maps supporter/leader categories to /admin?tab=supporters and others to /admin?tab=enquiries', () => {
  assert.equal(getAdminAreaUrl('https://gooddeed.day/', 'Supporting organisation'), 'https://gooddeed.day/admin?tab=supporters');
  assert.equal(getAdminAreaUrl('https://gooddeed.day', 'Statement of Support'), 'https://gooddeed.day/admin?tab=supporters');
  assert.equal(getAdminAreaUrl('https://gooddeed.day', 'General enquiry'), 'https://gooddeed.day/admin?tab=enquiries');
  assert.equal(getAdminAreaUrl('https://gooddeed.day', 'Media enquiry'), 'https://gooddeed.day/admin?tab=enquiries');
});

test('buildAdminNotificationEmail includes all submitted fields, HTML escaping, Approve & Publish link, and Admin link', () => {
  const mail = buildAdminNotificationEmail({
    enquiry: {
      category: 'Supporting organisation',
      fullName: 'Jane <Admin>',
      email: 'jane@surrendasoft.com',
      organisation: 'SurrendaSoft & Co',
      orgCategory: 'Software Technology Company',
      position: 'Director',
      phone: '0411000111',
      websiteUrl: 'https://surrendasoft.com',
      statementText: 'Light up Australia!',
      message: 'Happy to support',
      logoUrl: 'https://firebasestorage.googleapis.com/v0/b/test/o/logo.png?alt=media',
      photoUrl: 'https://firebasestorage.googleapis.com/v0/b/test/o/photo.png?alt=media',
      createdAt: '2026-12-05T01:00:00.000Z',
    },
    enquiryId: 'enq-42',
    siteUrl: 'https://gooddeed.day',
    approveUrl: 'https://gooddeed.day/api/approve-submission?token=abc123',
  });

  assert.ok(mail.subject.includes('Supporting organisation'));
  assert.ok(mail.subject.includes('SurrendaSoft & Co'));
  assert.ok(mail.html.includes('Jane &lt;Admin&gt;'));
  assert.ok(mail.html.includes('SurrendaSoft &amp; Co'));
  assert.ok(mail.html.includes('0411000111'));
  assert.ok(mail.html.includes('https://surrendasoft.com'));
  assert.ok(mail.html.includes('enq-42'));
  assert.ok(mail.html.includes('Approve &amp; Publish'));
  assert.ok(mail.html.includes('https://gooddeed.day/api/approve-submission?token=abc123'));
  assert.ok(mail.html.includes('https://gooddeed.day/admin?tab=supporters'));
  assert.ok(mail.text.includes('Approve & Publish: https://gooddeed.day/api/approve-submission?token=abc123'));
  assert.ok(mail.text.includes('Open Admin Console (if edits are required): https://gooddeed.day/admin?tab=supporters'));
});

test('buildSubmitterThankYouEmail uses exact subject Thank you for Supporting Good Deed Day', () => {
  const mail = buildSubmitterThankYouEmail({
    enquiry: {
      fullName: 'Andrew',
      category: 'Statement of Support',
    },
    siteUrl: 'https://gooddeed.day',
  });

  assert.equal(mail.subject, 'Thank you for Supporting Good Deed Day');
  assert.ok(mail.html.includes('Hi Andrew,'));
  assert.ok(mail.text.includes('Hi Andrew,'));
});

test('sendEnquiryEmails skips cleanly when SMTP credentials are absent and sends both emails when configured', async () => {
  const skipped = await sendEnquiryEmails({
    enquiry: { fullName: 'Test', email: 'test@example.org.au', category: 'General enquiry', message: 'Hi' },
    enquiryId: 'enq-1',
    env: {},
  });
  assert.deepEqual(skipped, { sentAdmin: false, sentSubmitter: false, skipped: true });

  const sent = [];
  const res = await sendEnquiryEmails({
    enquiry: {
      fullName: 'Andrew',
      email: 'andrew@example.org.au',
      category: 'Media enquiry',
      message: 'Press inquiry',
    },
    enquiryId: 'enq-2',
    approveUrl: null,
    env: {
      SMTP_HOST: 'smtp.example.com',
      SMTP_PORT: '587',
      SMTP_USERNAME: 'contact@gooddeed.day',
      SMTP_PASSWORD: 'secret',
      CLIENT_NOTIFY_EMAIL: 'client@example.org.au',
      SITE_URL: 'https://gooddeed.day',
    },
    createTransport: () => ({
      sendMail: async (msg) => {
        sent.push(msg);
      },
    }),
  });

  assert.deepEqual(res, { sentAdmin: true, sentSubmitter: true, skipped: false });
  assert.equal(sent.length, 2);
  assert.equal(sent[0].from, 'Good Deed Day <contact@gooddeed.day>');
  assert.equal(sent[0].to, 'client@example.org.au');
  assert.equal(sent[0].replyTo, 'andrew@example.org.au');
  assert.ok(sent[0].html.includes('https://gooddeed.day/admin?tab=enquiries'));
  assert.equal(sent[1].from, 'Good Deed Day <contact@gooddeed.day>');
  assert.equal(sent[1].to, 'andrew@example.org.au');
  assert.equal(sent[1].subject, 'Thank you for Supporting Good Deed Day');
});

test('firebase.json and firebase.staging.json rewrite /api/approve-submission to approveSubmission', () => {
  for (const cfgFile of ['firebase.json', 'firebase.staging.json']) {
    const cfg = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), cfgFile), 'utf8')) as {
      hosting?: { rewrites?: Array<{ source: string; function?: { functionId?: string } }> };
    };
    const rewrite = cfg.hosting?.rewrites?.find((r) => r.source === '/api/approve-submission');
    assert.ok(rewrite, `Missing /api/approve-submission rewrite in ${cfgFile}`);
    assert.equal(rewrite.function?.functionId, 'approveSubmission');
  }
});
