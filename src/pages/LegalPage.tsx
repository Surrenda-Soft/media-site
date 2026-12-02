export function PrivacyPage() {
  return (
    <div>
      <section className="section-ivory" style={{ padding: '3.5rem 0' }}>
        <div className="container-narrow">
          <span className="eyebrow">Governance</span>
          <h1>Privacy Policy</h1>
          <p className="section-lead">
            Good Deed Day is designed to minimise personal data collection and protect community privacy.
          </p>
        </div>
      </section>

      <section className="section section-white">
        <div className="container-narrow" style={{ lineHeight: 1.75 }}>
          <h2>1. Good Deed Logging (Light Up Australia)</h2>
          <p>
            Participation in Good Deed Day is free and does not require registration, login, names, email addresses,
            or phone numbers.
          </p>
          <p>
            When you log a good deed, only your Australian suburb/postcode area, state or territory, good deed
            category, and timestamp are recorded. Optional descriptions are moderated and are never automatically
            published. Only aggregated locality counts are displayed on the public map.
          </p>

          <h2>2. Contact Enquiries & Endorsements</h2>
          <p>
            When you submit an enquiry, Statement of Support, or Supporting Organisation request via the Contact page,
            your contact details are used solely to respond to your enquiry and review your submission. No
            endorsement, photograph, or organisation logo is published without explicit approval.
          </p>

          <h2>3. Prototype Notice</h2>
          <p>
            In this local prototype build, submissions are stored in your browser&apos;s <code>localStorage</code> for
            demonstration and review. In production on Google Firebase, submissions are validated by Cloud Functions
            and stored securely in Cloud Firestore.
          </p>
        </div>
      </section>
    </div>
  );
}

export function TermsPage() {
  return (
    <div>
      <section className="section-ivory" style={{ padding: '3.5rem 0' }}>
        <div className="container-narrow">
          <span className="eyebrow">Governance</span>
          <h1>Website Terms of Use</h1>
          <p className="section-lead">
            Guidelines for using the Good Deed Day national campaign website and resources.
          </p>
        </div>
      </section>

      <section className="section section-white">
        <div className="container-narrow" style={{ lineHeight: 1.75 }}>
          <h2>1. Campaign Resources</h2>
          <p>
            Official Good Deed Day logos, social graphics, and guides may be downloaded and shared freely to promote
            participation in Good Deed Day (14 December) without altering the approved emblem or foundational message.
          </p>

          <h2>2. Community Participation</h2>
          <p>
            Good Deed Day welcomes Australians of all faiths, cultures, ages, and backgrounds. Participation is
            voluntary, self-reported, and free of charge.
          </p>

          <h2>3. Provisional Information</h2>
          <p>
            Any proposed launch arrangements marked as provisional remain subject to confirmation by the organisers.
            This website does not imply official government recognition or endorsement unless explicitly confirmed.
          </p>
        </div>
      </section>
    </div>
  );
}
