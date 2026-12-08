import type { CSSProperties } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { useRouter } from '../router';

function formatPublishedDate(iso: string): string {
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) return iso;
    return new Intl.DateTimeFormat('en-AU', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
        timeZone: 'Australia/Sydney',
        timeZoneName: 'short',
    }).format(parsed);
}

export function Footer() {
    const { navigate } = useRouter();
    const { store } = useCampaign();

    const linkClick = (to: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
        e.preventDefault();
        navigate(to);
    };

    return (
        <footer style={styles.footer}>
            <div className="container" style={styles.inner}>
                <div
                    style={{
                        ...styles.brandCol,
                        alignItems: 'center',
                        textAlign: 'center',
                    }}
                >
                    <img
                        src="/assets/logos/christian-alliance-council-logo-white.png"
                        alt="Christian Alliance Council"
                        style={{ height: 150, width: 'auto', maxWidth: '100%', objectFit: 'contain', display: 'block' }}
                    />
                    <p style={styles.attribution}>
                        Initiated by the Christian Alliance Council of NSW, bringing together faith leaders, community
                        organisations and people across Australia.
                    </p>
                </div>

                <div style={styles.linksGrid}>
                    <div>
                        <h4 style={styles.colTitle}>Campaign</h4>
                        <ul style={styles.list}>
                            <li>
                                <a href="/" onClick={linkClick('/')} style={styles.link}>
                                    Home
                                </a>
                            </li>
                            <li>
                                <a href="/light-up-australia" onClick={linkClick('/light-up-australia')} style={styles.link}>
                                    Light Up Australia
                                </a>
                            </li>
                            <li>
                                <a href="/vision" onClick={linkClick('/vision')} style={styles.link}>
                                    National Vision & Statement
                                </a>
                            </li>
                            <li>
                                <a href="/media" onClick={linkClick('/media')} style={styles.link}>
                                    Media Centre
                                </a>
                            </li>
                            <li>
                                <a href="/resources" onClick={linkClick('/resources')} style={styles.link}>
                                    Promotion & Resources
                                </a>
                            </li>
                            <li>
                                <a href="/socials" onClick={linkClick('/socials')} style={styles.link}>
                                    Socials
                                </a>
                            </li>
                            <li>
                                <a href="/contact" onClick={linkClick('/contact')} style={styles.link}>
                                    Contact
                                </a>
                            </li>
                        </ul>
                    </div>

                    <div>
                        <h4 style={styles.colTitle}>Governance</h4>
                        <ul style={styles.list}>
                            <li>
                                <a href="/privacy" onClick={linkClick('/privacy')} style={styles.link}>
                                    Privacy Policy
                                </a>
                            </li>
                            <li>
                                <a href="/terms" onClick={linkClick('/terms')} style={styles.link}>
                                    Website Terms of Use
                                </a>
                            </li>
                        </ul>
                        <p style={styles.hashtagBlock}>
                            #GoodDeedDay &nbsp;#BeTheLight &nbsp;#DoGood &nbsp;#LightUpAustralia
                        </p>
                    </div>
                </div>

                <div
                    style={{
                        ...styles.brandCol,
                        alignItems: 'center',
                        textAlign: 'center',
                    }}
                >
                    <img
                        src="/assets/logos/GoodDeedLogo-Transparent-White.png"
                        alt="Good Deed Day — 14 December — Be the Light. Do Good."
                        style={{ height: 165, width: 'auto', display: 'block' }}
                    />
                    <p style={styles.foundational}>
                        <em>Where good overcomes evil and light overcomes darkness.</em>
                    </p>
                    <p style={styles.attribution}>{store.settings.initiatingAttribution}</p>
                </div>
            </div>

            <div style={styles.bottomBar}>
                <div className="container" style={styles.bottomInner}>
                    <span>
                        Good Deed Day — 14 December · Australia · Free national participation
                    </span>
                    <div style={styles.poweredByCol}>
                        <a
                            href="https://surrendasoft.com"
                            target="_blank"
                            rel="noopener noreferrer"
                            style={styles.poweredBy}
                            aria-label="Powered by SurrendaSoft — opens in a new tab"
                        >
                            <span>Powered by</span>
                            <img
                                src="/assets/logos/surrendasoft-signature-horizontal-white.png"
                                alt="SurrendaSoft"
                                style={styles.poweredByLogo}
                            />
                        </a>
                        <span style={styles.version}>Version: {__APP_VERSION__}</span>
                        <span style={styles.version} title={__LAST_PUBLISHED_AT__}>
                            Last Published: {formatPublishedDate(__LAST_PUBLISHED_AT__)}
                        </span>
                    </div>
                </div>
            </div>
        </footer>
    );
}

const styles: Record<string, CSSProperties> = {
    footer: {
        backgroundColor: 'var(--deep-teal)',
        color: 'var(--pure-white)',
        paddingTop: '3.5rem',
    },
    inner: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: '2.5rem',
        alignItems: 'start',
        paddingBottom: '2.5rem',
    },
    brandCol: {
        display: 'flex',
        flexDirection: 'column',
        gap: '0.85rem',
    },
    foundational: {
        color: 'var(--soft-sunlight)',
        fontSize: '1rem',
        margin: 0,
    },
    attribution: {
        color: 'rgba(255, 255, 255, 0.72)',
        fontSize: '0.875rem',
        margin: 0,
    },
    linksGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(2, minmax(130px, 1fr))',
        gap: '2rem',
    },
    colTitle: {
        color: 'var(--golden-sunshine)',
        fontSize: '0.9375rem',
        fontWeight: 700,
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
        marginBottom: '0.85rem',
    },
    list: {
        listStyle: 'none',
        padding: 0,
        margin: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem',
    },
    link: {
        color: 'rgba(255, 255, 255, 0.9)',
        textDecoration: 'none',
        fontSize: '0.95rem',
    },
    hashtagBlock: {
        marginTop: '1.25rem',
        fontSize: '0.8125rem',
        color: 'var(--soft-sunlight)',
        opacity: 0.9,
    },
    bottomBar: {
        borderTop: '1px solid rgba(255, 255, 255, 0.14)',
        padding: '1.15rem 0',
        fontSize: '0.85rem',
        color: 'rgba(255, 255, 255, 0.76)',
    },
    bottomInner: {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.75rem',
    },
    poweredByCol: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        gap: '0.25rem',
    },
    version: {
        color: 'rgba(255, 255, 255, 0.56)',
        fontSize: '0.75rem',
        letterSpacing: '0.03em',
        textAlign: 'right',
    },
    poweredBy: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.5rem',
        color: 'rgba(255, 255, 255, 0.78)',
        textDecoration: 'none',
    },
    poweredByLogo: {
        height: 36,
        width: 'auto',
        display: 'block',
        opacity: 0.92,
    },
};
