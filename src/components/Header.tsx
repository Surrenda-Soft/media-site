import { useEffect, useState, type CSSProperties } from 'react';
import { useCampaign } from '../context/CampaignContext';
import { useRouter } from '../router';
import { CloseIcon, LockIcon, MenuIcon, SparklesIcon, UnlockIcon } from './Icons';

const NAV_ITEMS = [
  { label: 'Home', path: '/' },
  { label: 'Media', path: '/media' },
  { label: 'Resources', path: '/resources' },
  { label: 'Socials', path: '/socials' },
  { label: 'Contact', path: '/contact' },
] as const;

export function Header() {
  const { route, navigate } = useRouter();
  const { store, adminSession } = useCampaign();
  const [mobileOpen, setMobileOpen] = useState(false);
  const isLightUpActive = route === '/light-up-australia';

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleNav = (to: string) => {
    setMobileOpen(false);
    navigate(to);
  };

  return (
    <header style={styles.headerWrap}>
      {store.settings.showUnderConstructionBanner && (
        <div style={styles.constructionBar} role="status">
          Under Construction
        </div>
      )}
      {/* Global Announcement Bar + Discreet Top-Right Admin Padlock */}
      <div style={styles.announcementBar}>
        <div className="container" style={styles.announcementInner}>
          <span>14 December — A National Day of Remembrance, Goodness and Unity.</span>
          <button
            type="button"
            onClick={() => handleNav('/admin')}
            aria-label={adminSession ? 'Open Admin Console (Signed in)' : 'Admin sign in'}
            title={adminSession ? `Admin signed in (${adminSession.email})` : 'Admin sign in'}
            style={{
              ...styles.padlockBtn,
              color: adminSession ? 'var(--golden-sunshine)' : 'rgba(255, 255, 255, 0.52)',
            }}
          >
            {adminSession ? <UnlockIcon size={14} /> : <LockIcon size={14} />}
          </button>
        </div>
      </div>

      {/* Main Navigation */}
      <div style={styles.navBar}>
        <div className="container" style={styles.navInner}>
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              handleNav('/');
            }}
            aria-label="Good Deed Day — Go to homepage"
            style={styles.logoLink}
          >
            <img
              src="/assets/logos/GoodDeedLogo-Transparent-Horizontal.png"
              alt="Good Deed Day — 14 December — Be the Light. Do Good."
              style={{ maxHeight: 100, maxWidth: '100%', width: 'auto', height: 'auto', display: 'block' }}
            />
          </a>

          {/* Desktop Navigation */}
          <nav aria-label="Main navigation" style={styles.desktopNav} className="desktop-nav">
            {NAV_ITEMS.map((item) => {
              const active = route === item.path;
              return (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav(item.path);
                  }}
                  aria-current={active ? 'page' : undefined}
                  style={{
                    ...styles.navLink,
                    ...(active ? styles.navLinkActive : {}),
                  }}
                >
                  {item.label}
                </a>
              );
            })}
            <a
              href="/light-up-australia"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/light-up-australia');
              }}
              aria-current={isLightUpActive ? 'page' : undefined}
              className="btn btn-primary btn-sm"
              style={{
                ...styles.ctaButton,
                ...(isLightUpActive ? styles.ctaButtonActive : {}),
              }}
            >
              <SparklesIcon size={16} />
              Light Up Australia
            </a>
          </nav>

          {/* Mobile Action + Menu Button */}
          <div style={styles.mobileControls} className="mobile-controls">
            <a
              href="/light-up-australia"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/light-up-australia');
              }}
              aria-current={isLightUpActive ? 'page' : undefined}
              className="btn btn-primary btn-sm"
              style={{
                padding: '0.45rem 0.85rem',
                fontSize: '0.85rem',
                ...(isLightUpActive ? styles.ctaButtonActive : {}),
              }}
            >
              Light Up
            </a>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              style={styles.menuBtn}
            >
              {mobileOpen ? <CloseIcon size={24} /> : <MenuIcon size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <nav id="mobile-nav-drawer" aria-label="Mobile navigation" style={styles.mobileDrawer} className="mobile-drawer">
            <div className="container" style={styles.mobileDrawerInner}>
              {NAV_ITEMS.map((item) => {
                const active = route === item.path;
                return (
                  <a
                    key={item.path}
                    href={item.path}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNav(item.path);
                    }}
                    aria-current={active ? 'page' : undefined}
                    style={{
                      ...styles.mobileLink,
                      ...(active ? styles.mobileLinkActive : {}),
                    }}
                  >
                    {item.label}
                  </a>
                );
              })}
              <a
                href="/light-up-australia"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('/light-up-australia');
                }}
                aria-current={isLightUpActive ? 'page' : undefined}
                className="btn btn-primary"
                style={{
                  width: '100%',
                  marginTop: '0.5rem',
                  ...(isLightUpActive ? styles.ctaButtonActive : {}),
                }}
              >
                <SparklesIcon size={18} />
                Light Up Australia
              </a>
            </div>
          </nav>
        )}
      </div>

      <style>{`
        .desktop-nav { display: none !important; }
        .mobile-controls { display: flex !important; }
        @media (min-width: 860px) {
          .desktop-nav { display: flex !important; }
          .mobile-controls { display: none !important; }
          .mobile-drawer { display: none !important; }
        }
      `}</style>
    </header>
  );
}

const styles: Record<string, CSSProperties> = {
  headerWrap: {
    position: 'sticky',
    top: 0,
    zIndex: 100,
    backgroundColor: 'var(--pure-white)',
    boxShadow: '0 2px 12px rgba(7, 62, 72, 0.06)',
  },
  constructionBar: {
    backgroundColor: '#B91C1C',
    color: '#FFFFFF',
    fontSize: '0.78rem',
    fontWeight: 700,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    padding: '0.32rem 1rem',
    textAlign: 'center',
  },
  announcementBar: {
    backgroundColor: 'var(--deep-teal)',
    color: 'var(--pure-white)',
    fontSize: '0.875rem',
    fontWeight: 500,
    padding: '0.5rem 0',
    textAlign: 'center',
  },
  announcementInner: {
    position: 'relative',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    paddingRight: '2.25rem',
    paddingLeft: '2.25rem',
  },
  padlockBtn: {
    position: 'absolute',
    right: '1.25rem',
    top: '50%',
    transform: 'translateY(-50%)',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 28,
    height: 28,
    borderRadius: '6px',
    border: 'none',
    background: 'transparent',
    cursor: 'pointer',
    padding: 0,
  },
  navBar: {
    backgroundColor: 'var(--pure-white)',
    borderBottom: '1px solid var(--border-subtle)',
  },
  navInner: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '1rem',
    paddingTop: '0.75rem',
    paddingBottom: '0.75rem',
  },
  logoLink: {
    display: 'inline-flex',
    alignItems: 'center',
    textDecoration: 'none',
    flexShrink: 1,
    minWidth: 0,
  },
  desktopNav: {
    display: 'flex',
    alignItems: 'center',
    gap: '1.75rem',
  },
  navLink: {
    fontFamily: 'var(--font-heading)',
    fontSize: '0.975rem',
    fontWeight: 600,
    color: 'var(--deep-teal)',
    textDecoration: 'none',
    padding: '0.35rem 0',
    borderBottomWidth: 2,
    borderBottomStyle: 'solid',
    borderBottomColor: 'transparent',
  },
  navLinkActive: {
    borderBottomColor: 'var(--golden-sunshine)',
  },
  ctaButton: {
    marginLeft: '0.25rem',
  },
  ctaButtonActive: {
    borderColor: 'var(--deep-teal)',
    boxShadow: '0 0 0 3px rgba(245, 174, 19, 0.45)',
  },
  mobileControls: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    flexShrink: 0,
  },
  menuBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 42,
    height: 42,
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--border-subtle)',
    backgroundColor: 'var(--pure-white)',
    color: 'var(--deep-teal)',
    cursor: 'pointer',
  },
  mobileDrawer: {
    borderTop: '1px solid var(--border-subtle)',
    backgroundColor: 'var(--pure-white)',
    padding: '1rem 0 1.25rem',
  },
  mobileDrawerInner: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
  },
  mobileLink: {
    fontFamily: 'var(--font-heading)',
    fontWeight: 600,
    fontSize: '1.0625rem',
    color: 'var(--deep-teal)',
    textDecoration: 'none',
    padding: '0.7rem 0.75rem',
    borderRadius: 'var(--radius-sm)',
  },
  mobileLinkActive: {
    backgroundColor: 'var(--warm-ivory)',
  },
};
