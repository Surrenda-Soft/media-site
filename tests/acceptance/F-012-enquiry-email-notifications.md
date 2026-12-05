---
{
  "id": "F-012",
  "title": "Enquiry Email Notifications, Submitter Thank-You & One-Click Approve & Publish",
  "status": "ready",
  "userStory": "As a Good Deed Day campaign organiser, I want an email sent via our SMTP setup whenever any enquiry or supporter form is submitted with all fields, an Approve & Publish link, and an Admin tab link, plus an automatic thank-you email to the submitter, so submissions are acknowledged immediately and easy to publish.",
  "criteria": [
    {
      "id": "12.1",
      "text": "Given any contactEnquiries submission, when onContactEnquiryCreated runs with SMTP configured, then an admin email containing all submitted fields is sent to CLIENT_NOTIFY_EMAIL.",
      "tests": [
        "tests/unit/f-012-enquiry-emails.test.ts"
      ]
    },
    {
      "id": "12.2",
      "text": "Given a Supporting Organisation or Leader Statement submission, when the admin email is built, then it includes an Approve & Publish link wired via /api/approve-submission to publish the draft item to publicSnapshots/site-content.",
      "tests": [
        "tests/unit/f-012-enquiry-emails.test.ts"
      ]
    },
    {
      "id": "12.3",
      "text": "Given any enquiry category, when the admin email is built, then it links to /admin?tab=supporters or /admin?tab=enquiries for edits, and AdminPage initializes its active tab from ?tab=.",
      "tests": [
        "tests/unit/f-012-enquiry-emails.test.ts"
      ]
    },
    {
      "id": "12.4",
      "text": "Given a valid submitter email address, when onContactEnquiryCreated runs, then a thank-you email with exact subject Thank you for Supporting Good Deed Day is sent to the submitter.",
      "tests": [
        "tests/unit/f-012-enquiry-emails.test.ts"
      ]
    }
  ]
}
---

# F-012: Enquiry Email Notifications, Submitter Thank-You & One-Click Approve & Publish

## Acceptance Criteria
### 12.1 Admin Notification Email with All Fields
- `buildAdminNotificationEmail` formats all submitted fields safely (HTML-escaped) and `sendEnquiryEmails` delivers to `CLIENT_NOTIFY_EMAIL`.

### 12.2 One-Click Approve & Publish
- `approveSubmission` Cloud Function + `/api/approve-submission` rewrite support `GET` confirmation and `POST` atomic publish.

### 12.3 Admin Tab Deep Link
- `getAdminAreaUrl` targets `/admin?tab=supporters` for supporter/leader submissions and `/admin?tab=enquiries` otherwise; `AdminPage` reads `?tab=`.

### 12.4 Submitter Thank-You Email
- `buildSubmitterThankYouEmail` uses exact subject `Thank you for Supporting Good Deed Day`.
