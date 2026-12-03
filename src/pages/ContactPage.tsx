import { useMemo, useState, type CSSProperties, type FormEvent } from 'react';
import {
  BuildingIcon,
  CheckCircleIcon,
  MessageHeartIcon,
  NewspaperIcon,
  UsersIcon,
} from '../components/Icons';
import { useCampaign } from '../context/CampaignContext';
import { useRouter } from '../router';
import { trackEvent } from '../services/analytics';
import { ENQUIRY_CATEGORIES, type EnquiryCategory } from '../types/campaign';
import { findProfanityInFields, PROFANITY_ERROR_MESSAGE } from '../services/profanityFilter';

const QUICK_CARDS: ReadonlyArray<{ label: string; category: EnquiryCategory; Icon: typeof UsersIcon }> = [
  { label: 'General Enquiries', category: 'General enquiry', Icon: MessageHeartIcon },
  { label: 'Leader Support', category: 'Statement of Support', Icon: UsersIcon },
  { label: 'Organisations', category: 'Supporting organisation', Icon: BuildingIcon },
  { label: 'Media Enquiries', category: 'Media enquiry', Icon: NewspaperIcon },
];

export function ContactPage() {
  const { search, navigate } = useRouter();
  const { submitEnquiry } = useCampaign();

  const [category, setCategory] = useState<EnquiryCategory>(() => {
    const params = new URLSearchParams(search);
    const catParam = params.get('category');
    if (catParam && (ENQUIRY_CATEGORIES as readonly string[]).includes(catParam)) {
      return catParam as EnquiryCategory;
    }
    return 'General enquiry';
  });
  const [fullName, setFullName] = useState('');
  const [organisation, setOrganisation] = useState('');
  const [position, setPosition] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [statementText, setStatementText] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [honeypot, setHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const isStatement = category === 'Statement of Support' || category === 'Faith and community leader participation';
  const isOrg = category === 'Supporting organisation';

  const hasProfanity = useMemo(
    () => findProfanityInFields([fullName, organisation, position, message, statementText]),
    [fullName, organisation, position, message, statementText]
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const res = await submitEnquiry({
      fullName,
      organisation,
      position,
      email,
      phone,
      category,
      message,
      statementText: isStatement ? statementText : undefined,
      websiteUrl: isOrg ? websiteUrl : undefined,
      consentAccepted,
      honeypot,
    });

    setSubmitting(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    setSubmitted(true);
    trackEvent('enquiry_submitted', { category });
    setFullName('');
    setOrganisation('');
    setPosition('');
    setEmail('');
    setPhone('');
    setMessage('');
    setStatementText('');
    setWebsiteUrl('');
    setConsentAccepted(false);
  };

  return (
    <div>
      {/* Header */}
      <section className="section-ivory" style={{ padding: '3.5rem 0' }}>
        <div className="container">
          <span className="eyebrow">Contact</span>
          <h1>Connect With Us</h1>
          <p className="section-lead" style={{ maxWidth: 740 }}>
            Together, we can let the light grow. We welcome enquiries from individuals, faith leaders, community
            organisations, schools, workplaces, government representatives and the media.
          </p>
        </div>
      </section>

      <section className="section section-white">
        <div className="container-narrow">
          {/* Quick Category Cards */}
          <div className="grid-2" style={{ marginBottom: '2rem' }}>
            {QUICK_CARDS.map(({ label, category: cardCat, Icon }) => {
              const active = category === cardCat;
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setCategory(cardCat);
                    setSubmitted(false);
                  }}
                  style={{
                    ...styles.quickCard,
                    ...(active ? styles.quickCardActive : {}),
                  }}
                >
                  <Icon size={22} color="#073E48" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {submitted ? (
            <div className="card-ivory" style={{ textAlign: 'center', padding: '2.5rem 1.75rem' }} role="status">
              <CheckCircleIcon size={44} color="#073E48" />
              <h2 style={{ marginTop: '0.75rem' }}>Thank you for connecting with Good Deed Day.</h2>
              <p style={{ fontSize: '1.1rem' }}>
                Together, may we bring forth goodness and light across Australia.
              </p>
              <p style={{ fontSize: '0.92rem', color: 'var(--slate-teal)' }}>
                Your enquiry has been securely received by the Good Deed Day campaign team. We will review your
                message and respond as soon as possible.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="btn btn-primary"
                style={{ marginTop: '1rem' }}
              >
                Send Another Enquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="card" style={styles.form} noValidate>
              {/* Honeypot anti-bot field */}
              <div style={{ position: 'absolute', left: '-9999px' }} aria-hidden="true">
                <label htmlFor="contact-website-hp">Leave blank</label>
                <input
                  id="contact-website-hp"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              <div style={styles.fieldGroup}>
                <label htmlFor="contact-category" style={styles.label}>
                  Enquiry category
                </label>
                <select
                  id="contact-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as EnquiryCategory)}
                  style={styles.input}
                >
                  {ENQUIRY_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid-2">
                <div style={styles.fieldGroup}>
                  <label htmlFor="contact-name" style={styles.label}>
                    Full name <span style={{ color: '#B45309' }}>*</span>
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    style={styles.input}
                  />
                </div>
                <div style={styles.fieldGroup}>
                  <label htmlFor="contact-email" style={styles.label}>
                    Email address <span style={{ color: '#B45309' }}>*</span>
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    style={styles.input}
                  />
                </div>
              </div>

              <div className="grid-2">
                <div style={styles.fieldGroup}>
                  <label htmlFor="contact-org" style={styles.label}>
                    Organisation (optional)
                  </label>
                  <input
                    id="contact-org"
                    type="text"
                    value={organisation}
                    onChange={(e) => setOrganisation(e.target.value)}
                    style={styles.input}
                  />
                </div>
                <div style={styles.fieldGroup}>
                  <label htmlFor="contact-pos" style={styles.label}>
                    Position / Role (optional)
                  </label>
                  <input
                    id="contact-pos"
                    type="text"
                    value={position}
                    onChange={(e) => setPosition(e.target.value)}
                    style={styles.input}
                  />
                </div>
              </div>

              <div style={styles.fieldGroup}>
                <label htmlFor="contact-phone" style={styles.label}>
                  Phone number (optional)
                </label>
                <input
                  id="contact-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  style={styles.input}
                />
              </div>

              {isStatement && (
                <div style={styles.conditionalBox}>
                  <label htmlFor="contact-statement" style={styles.label}>
                    Proposed Statement of Support
                  </label>
                  <textarea
                    id="contact-statement"
                    rows={3}
                    placeholder="Share your proposed statement of support for review and approval before publication."
                    value={statementText}
                    onChange={(e) => setStatementText(e.target.value)}
                    style={styles.textarea}
                  />
                </div>
              )}

              {isOrg && (
                <div style={styles.conditionalBox}>
                  <label htmlFor="contact-website" style={styles.label}>
                    Organisation Website URL
                  </label>
                  <input
                    id="contact-website"
                    type="url"
                    placeholder="https://example.org.au"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    style={styles.input}
                  />
                </div>
              )}

              <div style={styles.fieldGroup}>
                <label htmlFor="contact-message" style={styles.label}>
                  Message <span style={{ color: '#B45309' }}>*</span>
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  style={styles.textarea}
                />
              </div>

              <label style={styles.checkboxRow}>
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => setConsentAccepted(e.target.checked)}
                />
                <span>
                  I consent to the{' '}
                  <a
                    href="/privacy"
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('/privacy');
                    }}
                  >
                    Privacy Policy
                  </a>{' '}
                  for the purpose of responding to this enquiry. Nothing is published without explicit approval.
                </span>
              </label>

              {hasProfanity && (
                <div role="alert" style={styles.errorBox}>
                  {PROFANITY_ERROR_MESSAGE}
                </div>
              )}

              {error && (
                <div role="alert" style={styles.errorBox}>
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || hasProfanity}
                className="btn btn-primary btn-lg"
                style={{ width: '100%' }}
              >
                {submitting ? 'Sending Enquiry...' : 'Send Enquiry'}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  quickCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '1rem 1.25rem',
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--border-subtle)',
    backgroundColor: 'var(--warm-ivory)',
    fontFamily: 'var(--font-heading)',
    fontWeight: 600,
    fontSize: '1rem',
    color: 'var(--deep-teal)',
    cursor: 'pointer',
    textAlign: 'left',
  },
  quickCardActive: {
    borderColor: 'var(--golden-sunshine)',
    backgroundColor: 'var(--soft-sunlight)',
    boxShadow: 'var(--shadow-sm)',
  },
  form: {
    padding: '2rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1.15rem',
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem',
  },
  label: {
    fontFamily: 'var(--font-heading)',
    fontWeight: 600,
    fontSize: '0.95rem',
    color: 'var(--deep-teal)',
  },
  input: {
    width: '100%',
    padding: '0.75rem 0.9rem',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--border-strong)',
    fontSize: '1rem',
    fontFamily: 'var(--font-body)',
    color: 'var(--deep-teal)',
  },
  textarea: {
    width: '100%',
    padding: '0.75rem 0.9rem',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--border-strong)',
    fontSize: '1rem',
    fontFamily: 'var(--font-body)',
    color: 'var(--deep-teal)',
    resize: 'vertical',
  },
  conditionalBox: {
    padding: '1rem',
    borderRadius: 'var(--radius-sm)',
    backgroundColor: 'var(--warm-ivory)',
    border: '1px solid rgba(245, 174, 19, 0.35)',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem',
  },
  checkboxRow: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '0.6rem',
    fontSize: '0.92rem',
    cursor: 'pointer',
  },
  errorBox: {
    padding: '0.8rem 1rem',
    borderRadius: 'var(--radius-sm)',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FECACA',
    color: '#991B1B',
    fontSize: '0.95rem',
  },
};
