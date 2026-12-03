---
{
  "id": "F-003",
  "title": "Contact Enquiries & Endorsement Submissions",
  "status": "ready",
  "userStory": "As a community leader, organisation, or media representative, I want to submit enquiries and proposed statements of support with privacy consent, so that organisers can review and respond safely.",
  "criteria": [
    {
      "id": "3.1",
      "text": "Given the Contact enquiry submission handler, when a user submits an enquiry with valid email, http/https website URL, privacy consent, and empty honeypot, then the enquiry is recorded and unsafe or bot submissions are rejected.",
      "tests": [
        "tests/unit/f-003-contact-enquiries.test.ts"
      ]
    },
    {
      "id": "3.2",
      "text": "Given the 6-category safety and profanity filter on Light Up Australia and Contact custom text inputs, when unsafe or abusive text is entered on the client or submitted to Cloud Functions, then submission is blocked with an inline safety alert and exact client/server parity is maintained.",
      "tests": [
        "tests/unit/f-003-contact-enquiries.test.ts",
        "tests/integ/f-004-snapshot-and-functions.test.ts",
        "tests/uat/f-002-deed-modal-and-safety.spec.ts"
      ]
    }
  ]
}
---

# F-003 — Contact Enquiries & Endorsement Submissions

**User story:** As a community leader, organisation, or media representative, I want to submit enquiries and proposed statements of support with privacy consent, so that organisers can review and respond safely.

This file is the UAT specification. Linked unit / integ / UAT files prove the ACs.

### 3.1
- **Given** the Contact enquiry submission handler
- **When** a user submits an enquiry with valid email, http/https website URL, privacy consent, and empty honeypot
- **Then** the enquiry is recorded and unsafe or bot submissions are rejected

### 3.2
- **Given** the 6-category safety and profanity filter on Light Up Australia and Contact custom text inputs
- **When** unsafe or abusive text is entered on the client or submitted to Cloud Functions
- **Then** submission is blocked with an inline safety alert and exact client/server parity is maintained
