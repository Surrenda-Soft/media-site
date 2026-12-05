import { useMemo, useState, type CSSProperties, type FormEvent } from 'react';
import { BuildingIcon, CheckCircleIcon, UploadIcon, UsersIcon } from '../components/Icons';
import { useCampaign } from '../context/CampaignContext';
import { useRouter } from '../router';
import { trackEvent } from '../services/analytics';
import { isSafeImageSrc, uploadPublicSupporterAsset } from '../services/mediaUpload';
import { findProfanityInFields, PROFANITY_ERROR_MESSAGE } from '../services/profanityFilter';

type SupporterMode = 'org' | 'leader';

export function SupportUsPage() {
  const { search, navigate } = useRouter();
  const { submitEnquiry } = useCampaign();

  const [mode, setMode] = useState<SupporterMode>(() => {
    const params = new URLSearchParams(search);
    return params.get('type') === 'leader' ? 'leader' : 'org';
  });

  // Supporting Organisation state
  const [orgName, setOrgName] = useState('');
  const [orgCategory, setOrgCategory] = useState('Community Organisation');
  const [orgWebsite, setOrgWebsite] = useState('');
  const [orgLogoUrl, setOrgLogoUrl] = useState('');
  const [orgLocalPreview, setOrgLocalPreview] = useState('');
  const [orgUploading, setOrgUploading] = useState(false);
  const [orgContactName, setOrgContactName] = useState('');
  const [orgEmail, setOrgEmail] = useState('');
  const [orgPhone, setOrgPhone] = useState('');
  const [orgNotes, setOrgNotes] = useState('');

  // Leader Statement of Support state
  const [leaderName, setLeaderName] = useState('');
  const [leaderPosition, setLeaderPosition] = useState('');
  const [leaderOrg, setLeaderOrg] = useState('');
  const [leaderStatement, setLeaderStatement] = useState('');
  const [leaderPhotoUrl, setLeaderPhotoUrl] = useState('');
  const [leaderLocalPreview, setLeaderLocalPreview] = useState('');
  const [leaderUploading, setLeaderUploading] = useState(false);
  const [leaderEmail, setLeaderEmail] = useState('');
  const [leaderPhone, setLeaderPhone] = useState('');
  const [leaderNotes, setLeaderNotes] = useState('');

  // Shared state
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedMode, setSubmittedMode] = useState<SupporterMode | null>(null);

  const hasProfanity = useMemo(() => {
    if (mode === 'org') {
      return findProfanityInFields([orgName, orgCategory, orgContactName, orgNotes]);
    }
    return findProfanityInFields([leaderName, leaderPosition, leaderOrg, leaderStatement, leaderNotes]);
  }, [
    mode,
    orgName,
    orgCategory,
    orgContactName,
    orgNotes,
    leaderName,
    leaderPosition,
    leaderOrg,
    leaderStatement,
    leaderNotes,
  ]);

  const readPreviewDataUrl = (file: File, setter: (url: string) => void) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setter(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleOrgLogoUpload = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    readPreviewDataUrl(file, setOrgLocalPreview);
    setOrgUploading(true);
    const res = await uploadPublicSupporterAsset(file, 'logos');
    setOrgUploading(false);
    if (!res.ok) {
      setOrgLocalPreview('');
      setError(res.error);
      return;
    }
    setOrgLogoUrl(res.url);
  };

  const handleLeaderPhotoUpload = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    readPreviewDataUrl(file, setLeaderLocalPreview);
    setLeaderUploading(true);
    const res = await uploadPublicSupporterAsset(file, 'photos');
    setLeaderUploading(false);
    if (!res.ok) {
      setLeaderLocalPreview('');
      setError(res.error);
      return;
    }
    setLeaderPhotoUrl(res.url);
  };

  const handleOrgSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!orgName.trim()) {
      setError('Please enter your organisation name.');
      return;
    }

    setSubmitting(true);
    const res = await submitEnquiry({
      fullName: orgContactName.trim(),
      organisation: orgName.trim(),
      orgCategory: orgCategory.trim() || 'Community Organisation',
      websiteUrl: orgWebsite.trim() || undefined,
      logoUrl: orgLogoUrl.trim() || undefined,
      email: orgEmail.trim(),
      phone: orgPhone.trim() || undefined,
      category: 'Supporting organisation',
      message: orgNotes.trim() || `Supporting organisation submission from ${orgName.trim()}`,
      consentAccepted,
      honeypot,
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    trackEvent('enquiry_submitted', { category: 'Supporting organisation' });
    setSubmittedMode('org');
    setOrgName('');
    setOrgCategory('Community Organisation');
    setOrgWebsite('');
    setOrgLogoUrl('');
    setOrgLocalPreview('');
    setOrgContactName('');
    setOrgEmail('');
    setOrgPhone('');
    setOrgNotes('');
    setConsentAccepted(false);
  };

  const handleLeaderSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!leaderStatement.trim()) {
      setError('Please enter your Statement of Support.');
      return;
    }

    setSubmitting(true);
    const res = await submitEnquiry({
      fullName: leaderName.trim(),
      position: leaderPosition.trim() || undefined,
      organisation: leaderOrg.trim() || undefined,
      statementText: leaderStatement.trim(),
      photoUrl: leaderPhotoUrl.trim() || undefined,
      email: leaderEmail.trim(),
      phone: leaderPhone.trim() || undefined,
      category: 'Statement of Support',
      message: leaderNotes.trim() || leaderStatement.trim(),
      consentAccepted,
      honeypot,
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    trackEvent('enquiry_submitted', { category: 'Statement of Support' });
    setSubmittedMode('leader');
    setLeaderName('');
    setLeaderPosition('');
    setLeaderOrg('');
    setLeaderStatement('');
    setLeaderPhotoUrl('');
    setLeaderLocalPreview('');
    setLeaderEmail('');
    setLeaderPhone('');
    setLeaderNotes('');
    setConsentAccepted(false);
  };

  return (
    <div>
      <section className="section-ivory" style={{ padding: '3.5rem 0' }}>
        <div className="container">
          <span className="eyebrow">Supporter &amp; Leader Intake</span>
          <h1>Partner With Good Deed Day</h1>
          <p className="section-lead" style={{ maxWidth: 740 }}>
            Submit your Supporting Organisation logo and details, or provide a Leader Statement of Support and headshot.
            All submissions are queued as drafts for campaign team review before publication.
          </p>
        </div>
      </section>

      <section className="section section-white">
        <div className="container-narrow">
          <div className="grid-2" style={{ marginBottom: '2rem' }}>
            <button
              type="button"
              aria-pressed={mode === 'org'}
              onClick={() => {
                setMode('org');
                setSubmittedMode(null);
                setError(null);
              }}
              style={{
                ...styles.quickCard,
                ...(mode === 'org' ? styles.quickCardActive : {}),
              }}
            >
              <BuildingIcon size={22} color="#073E48" />
              <span>Supporting Organisation</span>
            </button>
            <button
              type="button"
              aria-pressed={mode === 'leader'}
              onClick={() => {
                setMode('leader');
                setSubmittedMode(null);
                setError(null);
              }}
              style={{
                ...styles.quickCard,
                ...(mode === 'leader' ? styles.quickCardActive : {}),
              }}
            >
              <UsersIcon size={22} color="#073E48" />
              <span>Leader — Statement of Support</span>
            </button>
          </div>

          {submittedMode ? (
            <div className="card-ivory" style={{ textAlign: 'center', padding: '2.5rem 1.75rem' }} role="status">
              <CheckCircleIcon size={44} color="#073E48" />
              <h2 style={{ marginTop: '0.75rem' }}>
                {submittedMode === 'org'
                  ? 'Thank you for registering your Supporting Organisation.'
                  : 'Thank you for submitting your Statement of Support.'}
              </h2>
              <p style={{ fontSize: '1.05rem' }}>
                Your submission has been received and queued as a <strong>DRAFT</strong> for campaign admin review.
                Nothing is published publicly until approved.
              </p>
              <button
                type="button"
                onClick={() => setSubmittedMode(null)}
                className="btn btn-primary"
                style={{ marginTop: '1rem' }}
              >
                Submit Another Entry
              </button>
            </div>
          ) : mode === 'org' ? (
            <form onSubmit={handleOrgSubmit} className="card" style={styles.form} noValidate>
              <h2 style={{ marginTop: 0, marginBottom: '0.25rem' }}>Add your Supporting Organisation</h2>
              <div style={{ position: 'absolute', left: '-9999px' }} aria-hidden="true">
                <label htmlFor="support-org-hp">Leave blank</label>
                <input
                  id="support-org-hp"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              <div style={styles.fieldGroup}>
                <label htmlFor="support-org-name" style={styles.label}>
                  Organisation Name <span style={{ color: '#B45309' }}>*</span>
                </label>
                <input
                  id="support-org-name"
                  type="text"
                  required
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  style={styles.input}
                />
              </div>

              <div className="grid-2">
                <div style={styles.fieldGroup}>
                  <label htmlFor="support-org-category" style={styles.label}>
                    Category
                  </label>
                  <input
                    id="support-org-category"
                    type="text"
                    value={orgCategory}
                    onChange={(e) => setOrgCategory(e.target.value)}
                    style={styles.input}
                  />
                </div>
                <div style={styles.fieldGroup}>
                  <label htmlFor="support-org-website" style={styles.label}>
                    Website URL (optional)
                  </label>
                  <input
                    id="support-org-website"
                    type="text"
                    inputMode="url"
                    placeholder="example.org.au or https://example.org.au"
                    value={orgWebsite}
                    onChange={(e) => setOrgWebsite(e.target.value)}
                    style={styles.input}
                  />
                </div>
              </div>

              <div style={styles.fieldGroup}>
                <label htmlFor="support-org-logo-file" style={styles.label}>
                  Upload Logo (PNG, SVG, JPG, WebP) or Paste URL
                </label>
                <div style={styles.uploadRow}>
                  <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                    <UploadIcon size={15} />
                    {orgUploading ? 'Uploading...' : 'Choose Logo File'}
                    <input
                      id="support-org-logo-file"
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        void handleOrgLogoUpload(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <input
                    id="support-org-logo-url"
                    type="text"
                    placeholder="https://... or uploaded automatically"
                    value={orgLogoUrl}
                    onChange={(e) => {
                      setOrgLogoUrl(e.target.value);
                      setOrgLocalPreview('');
                    }}
                    style={{ ...styles.input, flex: '1 1 200px', minWidth: 0 }}
                  />
                </div>
                {(orgLocalPreview || orgLogoUrl) && isSafeImageSrc(orgLocalPreview || orgLogoUrl) && (
                  <div style={{ ...styles.previewBox, gap: '0.75rem' }}>
                    <img
                      src={orgLocalPreview || orgLogoUrl}
                      alt="Uploaded organisation logo preview"
                      style={{ maxHeight: 56, maxWidth: 160, width: 'auto', objectFit: 'contain' }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setOrgLogoUrl('');
                        setOrgLocalPreview('');
                      }}
                      className="btn btn-secondary btn-sm"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              <div className="grid-2">
                <div style={styles.fieldGroup}>
                  <label htmlFor="support-org-contact-name" style={styles.label}>
                    Contact Full Name <span style={{ color: '#B45309' }}>*</span>
                  </label>
                  <input
                    id="support-org-contact-name"
                    type="text"
                    required
                    value={orgContactName}
                    onChange={(e) => setOrgContactName(e.target.value)}
                    style={styles.input}
                  />
                </div>
                <div style={styles.fieldGroup}>
                  <label htmlFor="support-org-email" style={styles.label}>
                    Contact Email <span style={{ color: '#B45309' }}>*</span>
                  </label>
                  <input
                    id="support-org-email"
                    type="email"
                    required
                    value={orgEmail}
                    onChange={(e) => setOrgEmail(e.target.value)}
                    style={styles.input}
                  />
                </div>
              </div>

              <div className="grid-2">
                <div style={styles.fieldGroup}>
                  <label htmlFor="support-org-phone" style={styles.label}>
                    Phone number (optional)
                  </label>
                  <input
                    id="support-org-phone"
                    type="tel"
                    value={orgPhone}
                    onChange={(e) => setOrgPhone(e.target.value)}
                    style={styles.input}
                  />
                </div>
                <div style={styles.fieldGroup}>
                  <label htmlFor="support-org-notes" style={styles.label}>
                    Notes (optional)
                  </label>
                  <input
                    id="support-org-notes"
                    type="text"
                    placeholder="Optional message for the campaign team"
                    value={orgNotes}
                    onChange={(e) => setOrgNotes(e.target.value)}
                    style={styles.input}
                  />
                </div>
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
                  and confirm our organisation authorises Good Deed Day to review this submission. Nothing is published
                  without approval.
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
                disabled={submitting || orgUploading || hasProfanity}
                className="btn btn-primary btn-lg"
                style={{ width: '100%' }}
              >
                {submitting ? 'Submitting Organisation...' : 'Submit Supporting Organisation'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLeaderSubmit} className="card" style={styles.form} noValidate>
              <h2 style={{ marginTop: 0, marginBottom: '0.25rem' }}>Add your Statement of Support</h2>
              <div style={{ position: 'absolute', left: '-9999px' }} aria-hidden="true">
                <label htmlFor="support-leader-hp">Leave blank</label>
                <input
                  id="support-leader-hp"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              <div className="grid-2">
                <div style={styles.fieldGroup}>
                  <label htmlFor="support-leader-name" style={styles.label}>
                    Full Name <span style={{ color: '#B45309' }}>*</span>
                  </label>
                  <input
                    id="support-leader-name"
                    type="text"
                    required
                    value={leaderName}
                    onChange={(e) => setLeaderName(e.target.value)}
                    style={styles.input}
                  />
                </div>
                <div style={styles.fieldGroup}>
                  <label htmlFor="support-leader-email" style={styles.label}>
                    Email address <span style={{ color: '#B45309' }}>*</span>
                  </label>
                  <input
                    id="support-leader-email"
                    type="email"
                    required
                    value={leaderEmail}
                    onChange={(e) => setLeaderEmail(e.target.value)}
                    style={styles.input}
                  />
                </div>
              </div>

              <div className="grid-2">
                <div style={styles.fieldGroup}>
                  <label htmlFor="support-leader-position" style={styles.label}>
                    Position / Title
                  </label>
                  <input
                    id="support-leader-position"
                    type="text"
                    value={leaderPosition}
                    onChange={(e) => setLeaderPosition(e.target.value)}
                    style={styles.input}
                  />
                </div>
                <div style={styles.fieldGroup}>
                  <label htmlFor="support-leader-org" style={styles.label}>
                    Organisation
                  </label>
                  <input
                    id="support-leader-org"
                    type="text"
                    value={leaderOrg}
                    onChange={(e) => setLeaderOrg(e.target.value)}
                    style={styles.input}
                  />
                </div>
              </div>

              <div style={styles.fieldGroup}>
                <label htmlFor="support-leader-statement" style={styles.label}>
                  Statement of Support <span style={{ color: '#B45309' }}>*</span>
                </label>
                <textarea
                  id="support-leader-statement"
                  rows={4}
                  required
                  placeholder="Share your proposed statement of support for review and approval before publication."
                  value={leaderStatement}
                  onChange={(e) => setLeaderStatement(e.target.value)}
                  style={styles.textarea}
                />
              </div>

              <div style={styles.fieldGroup}>
                <label htmlFor="support-leader-photo-file" style={styles.label}>
                  Headshot Photo (optional)
                </label>
                <div style={styles.uploadRow}>
                  <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                    <UploadIcon size={15} />
                    {leaderUploading ? 'Uploading...' : 'Upload Photo'}
                    <input
                      id="support-leader-photo-file"
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        void handleLeaderPhotoUpload(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <input
                    id="support-leader-photo-url"
                    type="text"
                    placeholder="https://... or uploaded automatically"
                    value={leaderPhotoUrl}
                    onChange={(e) => {
                      setLeaderPhotoUrl(e.target.value);
                      setLeaderLocalPreview('');
                    }}
                    style={{ ...styles.input, flex: '1 1 200px', minWidth: 0 }}
                  />
                </div>
                {(leaderLocalPreview || leaderPhotoUrl) && isSafeImageSrc(leaderLocalPreview || leaderPhotoUrl) && (
                  <div style={{ ...styles.previewBox, gap: '0.75rem' }}>
                    <img
                      src={leaderLocalPreview || leaderPhotoUrl}
                      alt="Uploaded leader headshot preview"
                      style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover' }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setLeaderPhotoUrl('');
                        setLeaderLocalPreview('');
                      }}
                      className="btn btn-secondary btn-sm"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              <div className="grid-2">
                <div style={styles.fieldGroup}>
                  <label htmlFor="support-leader-phone" style={styles.label}>
                    Phone number (optional)
                  </label>
                  <input
                    id="support-leader-phone"
                    type="tel"
                    value={leaderPhone}
                    onChange={(e) => setLeaderPhone(e.target.value)}
                    style={styles.input}
                  />
                </div>
                <div style={styles.fieldGroup}>
                  <label htmlFor="support-leader-notes" style={styles.label}>
                    Notes (optional)
                  </label>
                  <input
                    id="support-leader-notes"
                    type="text"
                    placeholder="Optional note for the campaign team"
                    value={leaderNotes}
                    onChange={(e) => setLeaderNotes(e.target.value)}
                    style={styles.input}
                  />
                </div>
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
                  for the purpose of reviewing this Statement of Support. Nothing is published without explicit approval.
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
                disabled={submitting || leaderUploading || hasProfanity}
                className="btn btn-primary btn-lg"
                style={{ width: '100%' }}
              >
                {submitting ? 'Submitting Statement...' : 'Submit Statement of Support'}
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
  uploadRow: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '0.65rem',
  },
  previewBox: {
    marginTop: '0.4rem',
    padding: '0.6rem',
    borderRadius: 'var(--radius-sm)',
    backgroundColor: 'var(--warm-ivory)',
    border: '1px solid var(--border-subtle)',
    display: 'inline-flex',
    alignItems: 'center',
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
